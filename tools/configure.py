"""Linux deployment setup. Run locally, never in CI.
python3 -m venv ~/.venvs/gaa
~/.venvs/gaa/bin/pip install google-auth-oauthlib
gh auth login --hostname github.com --web
~/.venvs/gaa/bin/python tools/configure.py ~/Downloads/NEW_CLIENT.json
Requires gh, a Desktop OAuth client and a protected apps-script environment.
Pass --repo owner/name for a different team's repository.
"""
import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ENV = 'apps-script'
SCOPES = ['https://www.googleapis.com/auth/script.' + x
          for x in ('projects', 'deployments')]


def gh(*args, value=None):
    env = dict(os.environ, GH_HOST='github.com', GH_PROMPT_DISABLED='1')
    env.pop('GH_DEBUG', None)
    return subprocess.run(['gh', *args], input=value or '', text=True,
                          capture_output=True, check=True, env=env).stdout


def protect(repo):
    path = f'repos/{repo}/environments/{ENV}'
    settings = json.loads(gh('api', path))
    rules = settings.get('protection_rules', [])
    if not any(r['type'] == 'required_reviewers' and r.get('reviewers') for r in rules):
        sys.exit('Set a required reviewer on apps-script before uploading credentials.')
    policies = json.loads(gh('api', path + '/deployment-branch-policies'))
    entries = policies['branch_policies']
    if (policies['total_count'] != 1 or entries[0]['name'] != 'main'
            or entries[0].get('type', 'branch') != 'branch'):
        sys.exit('Restrict apps-script to the main branch only.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('client', type=Path)
    parser.add_argument('--repo', default='irishshagua/gaa-team-admin')
    args = parser.parse_args()
    repo = args.repo
    if not re.fullmatch(r'[A-Za-z0-9-]+/[A-Za-z0-9_.-]+', repo):
        sys.exit('Use owner/repository.')
    client = json.loads(args.client.read_text())['installed']
    if (client['auth_uri'] not in ('https://accounts.google.com/o/oauth2/auth',
                                   'https://accounts.google.com/o/oauth2/v2/auth')
            or client['token_uri'] != 'https://oauth2.googleapis.com/token'):
        sys.exit('Expected a Google Desktop client.')
    print('Google Cloud project:', client['project_id'])
    print('GitHub destination:', repo, ENV)
    print('Checking GitHub access and environment protections...')
    protect(repo)
    print('Google permission covers all Apps Script projects this account can manage.')
    print('This replaces three Google OAuth environment secrets. No deployments run.')
    if input('Confirm the destination by typing owner/repository: ').strip() != repo:
        sys.exit('Cancelled.')
    from google_auth_oauthlib.flow import InstalledAppFlow
    flow = InstalledAppFlow.from_client_config({'installed': client}, SCOPES,
                                              autogenerate_code_verifier=True)
    creds = flow.run_local_server(host='127.0.0.1', port=0, prompt='consent',
                                  access_type='offline', timeout_seconds=300,
                                  authorization_prompt_message='Finish Google sign-in in your browser.')
    if not creds.refresh_token or not set(SCOPES).issubset(creds.granted_scopes or creds.scopes or []):
        sys.exit('Missing offline permission or required scopes. No changes.')
    for name, value in [('GOOGLE_CLIENT_ID', client['client_id']),
                        ('GOOGLE_CLIENT_SECRET', client['client_secret']),
                        ('GOOGLE_REFRESH_TOKEN', creds.refresh_token)]:
        print('Setting', name)
        gh('secret', 'set', name, '--env', ENV, '--repo', repo, value=value)
    print('OAuth secrets saved. Script IDs and deployment IDs are separate. See SETUP.md.')


if __name__ == '__main__':
    try:
        main()
    except FileNotFoundError:
        sys.exit('Check the JSON path and that gh is installed.')
    except subprocess.CalledProcessError:
        sys.exit('Check gh auth status, repository admin access and apps-script settings. Earlier writes may have succeeded.')
    except ImportError:
        sys.exit('Install google-auth-oauthlib in your virtual environment.')
    except Exception as error:
        sys.exit('Setup stopped: ' + type(error).__name__ + '. Do not share credentials or callback URLs.')
